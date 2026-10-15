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
List<Object>nodes=list(d.get("nodes"));if(d.get("root")==null)return new ArrayList<>();Map<Long,Map<String,Object>>byId=new HashMap<>();for(Object o:nodes)byId.put(num(obj(o).get("id")),obj(o));Map<Long,Long>next=new HashMap<>();List<Long>level=new ArrayList<>();level.add(num(d.get("root")));while(!level.isEmpty()){List<Long>below=new ArrayList<>();for(int i=0;i<level.size();i++){next.put(level.get(i),i+1<level.size()?level.get(i+1):null);Map<String,Object>n=byId.get(level.get(i));for(String key:Arrays.asList("left","right"))if(n.get(key)!=null)below.add(num(n.get(key)));}level=below;}List<Long>ids=new ArrayList<>(byId.keySet());Collections.sort(ids);List<Object>out=new ArrayList<>();for(long id:ids){Map<String,Object>o=new LinkedHashMap<>();o.put("id",id);o.put("next",next.get(id));out.add(o);}return out;
    }
}
