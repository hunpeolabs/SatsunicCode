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
Tree t=new Tree(d.get("tree"));long key=num(d.get("key"));T at=t.root,parent=null;boolean left=false;while(at!=null&&at.v!=key){parent=at;left=key<at.v;at=left?at.l:at.r;}if(at==null)return treeOut(t.root,t.nodes.values());if(at.l!=null&&at.r!=null){T sp=at,s=at.r;boolean sl=false;while(s.l!=null){sp=s;s=s.l;sl=true;}at.v=s.v;if(sl)sp.l=s.r;else sp.r=s.r;t.nodes.remove(s.id);}else{T replacement=at.l!=null?at.l:at.r;if(parent==null)t.root=replacement;else if(left)parent.l=replacement;else parent.r=replacement;t.nodes.remove(at.id);}return treeOut(t.root,t.nodes.values());
    }
}
