import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
long[]parent=arr(d.get("parent"));Map<Integer,Long>owners=new HashMap<>();List<List<Integer>>children=new ArrayList<>();for(int i=0;i<parent.length;i++)children.add(new ArrayList<>());for(int i=0;i<parent.length;i++)if(parent[i]>=0)children.get((int)parent[i]).add(i);List<Boolean>out=new ArrayList<>();for(Object raw:list(d.get("operations"))){Map<String,Object>o=obj(raw);int node=(int)num(o.get("node"));long user=num(o.get("user"));String op=str(o.get("op"));if(op.equals("lock")){boolean ok=!owners.containsKey(node);if(ok)owners.put(node,user);out.add(ok);}else if(op.equals("unlock")){boolean ok=owners.containsKey(node)&&owners.get(node)==user;if(ok)owners.remove(node);out.add(ok);}else{boolean valid=true;for(int at=node;at!=-1;at=(int)parent[at])if(owners.containsKey(at))valid=false;List<Integer>q=new ArrayList<>(children.get(node)),locked=new ArrayList<>();if(valid)for(int i=0;i<q.size();i++){int at=q.get(i);if(owners.containsKey(at))locked.add(at);q.addAll(children.get(at));}boolean ok=valid&&!locked.isEmpty();if(ok){for(int at:locked)owners.remove(at);owners.put(node,user);}out.add(ok);}}return out;
    }
}
