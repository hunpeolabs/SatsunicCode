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
StringBuilder s=new StringBuilder();int k=(int)num(d.get("k"));for(char c:str(d.get("digits")).toCharArray()){while(k>0&&s.length()>0&&s.charAt(s.length()-1)>c){s.setLength(s.length()-1);k--;}s.append(c);}s.setLength(s.length()-k);int i=0;while(i<s.length()&&s.charAt(i)=='0')i++;return i==s.length()?"0":s.substring(i);
    }
}
