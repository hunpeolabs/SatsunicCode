import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static class T {long id,v;T l,r;T(long i,long v){id=i;this.v=v;}}
static class Tree {T root;LinkedHashMap<Long,T> nodes=new LinkedHashMap<>();Tree(Object raw){Map<String,Object>d=obj(raw);for(Object o:list(d.get("nodes"))){Map<String,Object>n=obj(o);long id=num(n.get("id"));nodes.put(id,new T(id,num(n.get("value"))));}for(Object o:list(d.get("nodes"))){Map<String,Object>n=obj(o);T t=nodes.get(num(n.get("id")));t.l=n.get("left")==null?null:nodes.get(num(n.get("left")));t.r=n.get("right")==null?null:nodes.get(num(n.get("right")));}root=d.get("root")==null?null:nodes.get(num(d.get("root")));}}
static Map<String,Object> nodeOut(T n){Map<String,Object>o=new LinkedHashMap<>();o.put("id",n.id);o.put("value",n.v);o.put("left",n.l==null?null:n.l.id);o.put("right",n.r==null?null:n.r.id);return o;}
static Object treeOut(T root,Collection<T>nodes){Map<String,Object>o=new LinkedHashMap<>();o.put("root",root==null?null:root.id);List<Object>a=new ArrayList<>();for(T n:nodes)a.add(nodeOut(n));o.put("nodes",a);return o;}
static void walk(T n,int mode,List<Long>out){if(n==null)return;if(mode==0)out.add(n.v);walk(n.l,mode,out);if(mode==1)out.add(n.v);walk(n.r,mode,out);if(mode==2)out.add(n.v);}
static int height(T n,Map<T,Integer>h){if(n==null)return 0;int v=1+Math.max(height(n.l,h),height(n.r,h));h.put(n,v);return v;}
static boolean same(T a,T b){return a==null||b==null?a==b:a.v==b.v&&same(a.l,b.l)&&same(a.r,b.r);}
static List<List<Long>> levels(T n){List<List<Long>>out=new ArrayList<>();List<T>q=new ArrayList<>();if(n!=null)q.add(n);while(!q.isEmpty()){List<T>next=new ArrayList<>();List<Long>row=new ArrayList<>();for(T t:q){row.add(t.v);if(t.l!=null)next.add(t.l);if(t.r!=null)next.add(t.r);}out.add(row);q=next;}return out;}

    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
Tree t=new Tree(d.get("tree"));if(t.root==null)return "0";List<T>q=new ArrayList<>();List<java.math.BigInteger>positions=new ArrayList<>();q.add(t.root);positions.add(java.math.BigInteger.ZERO);java.math.BigInteger best=java.math.BigInteger.ONE;while(!q.isEmpty()){java.math.BigInteger base=positions.get(0);best=best.max(positions.get(positions.size()-1).subtract(base).add(java.math.BigInteger.ONE));List<T>next=new ArrayList<>();List<java.math.BigInteger>np=new ArrayList<>();for(int i=0;i<q.size();i++){T n=q.get(i);java.math.BigInteger pos=positions.get(i).subtract(base).shiftLeft(1);if(n.l!=null){next.add(n.l);np.add(pos);}if(n.r!=null){next.add(n.r);np.add(pos.add(java.math.BigInteger.ONE));}}q=next;positions=np;}return best.toString();
    }
}
